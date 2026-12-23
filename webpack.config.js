const TerserPlugin = require('terser-webpack-plugin');

module.exports = {
  entry: {
    "minimizedChatGptToMarkdown": "./src/chatGptToMarkdown.js"
  },
  output: {
    filename: '[name].js',
    path: __dirname + '/dist'
  },
  module: {
    rules: [
      {
        test: /\.js$/,
        exclude: /node_modules/,
        use: {
          loader: 'babel-loader',
          options: {
            // Chrome 88 is the first version that supports Manifest V3
            presets: [['@babel/preset-env', { targets: { chrome: '88' } }]]
          }
        }
      }
    ]
  },
  optimization: {
    minimize: true,
    minimizer: [
      new TerserPlugin({
        extractComments: false,
        terserOptions: {
          compress: {
            drop_console: false,
          }
        }
      })
    ]
  }
};

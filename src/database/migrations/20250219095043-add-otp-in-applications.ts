'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    //add otp in Applications
    await queryInterface.addColumn('Applications', 'otp', {
      type: Sequelize.STRING,
      allowNull: true,
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    //remove otp from Applications
    await queryInterface.removeColumn('Applications', 'otp');
  },
};
